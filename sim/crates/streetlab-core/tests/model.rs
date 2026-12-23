//! 各模型元件的行為測試。

mod common;

use common::{busy, design, preset};
use streetlab_core::conflict::{Approach, Party, ZoneTracker, ttc};
use streetlab_core::idm::{self, VehicleKind};
use streetlab_core::{
    Direction, Movement, PedState, Phase, Scenario, SegmentKind as K, SimError, Simulation,
    StreetDesign, Thresholds, TrafficSide,
};

#[test]
fn idm_converges_to_analytic_equilibrium_gap() {
    for kind in [VehicleKind::Car, VehicleKind::Motorcycle, VehicleKind::Bus] {
        let p = kind.params();
        let (v0, lead_v, dt) = (13.9_f64.min(p.max_speed), 8.0, 0.1);
        let (mut gap, mut v) = (60.0, 0.0);
        for _ in 0..6000 {
            let a = idm::acceleration(&p, v0, v, Some((gap, lead_v)));
            let (dx, next) = idm::advance(v, a, dt);
            gap += lead_v * dt - dx;
            v = next;
        }
        // 解析值：(s0 + vT) / sqrt(1 - (v/v0)^4)
        let r = lead_v / v0;
        let expected = (p.min_gap_m + lead_v * p.time_headway_s) / (1.0 - r * r * r * r).sqrt();
        assert!(
            (gap - expected).abs() < 1e-3,
            "{kind:?}: {gap} vs {expected}"
        );
        assert!((v - lead_v).abs() < 1e-4);
        assert!((idm::equilibrium_gap(&p, v0, lead_v) - expected).abs() < 1e-12);
    }
}

#[test]
fn integration_never_reverses() {
    let (dx, v) = idm::advance(0.5, -9.0, 0.1);
    assert_eq!(v, 0.0);
    assert!((dx - 0.25 / 18.0).abs() < 1e-12);
}

#[test]
fn pet_hand_computed() {
    let mut z = ZoneTracker::default();
    assert_eq!(z.enter(Party::Vehicle, 1, 1.0), None);
    z.exit(Party::Vehicle, 1, 2.0);
    // 車 2.0 s 離開，行人 3.5 s 進入 → PET 1.5 s。
    assert_eq!(z.enter(Party::Pedestrian, 2, 3.5), Some(1.5));
    // 行人仍在區內時車進入 → 0。
    assert_eq!(z.enter(Party::Vehicle, 3, 4.0), Some(0.0));
    z.exit(Party::Pedestrian, 2, 5.0);
    z.exit(Party::Vehicle, 3, 6.0);
    // 同類接續不算衝突；與行人 5.0 s 離開相隔 2.25 s。
    assert_eq!(z.enter(Party::Vehicle, 4, 7.25), Some(2.25));
    z.exit(Party::Vehicle, 4, 8.0);
    // 超過記錄上限。
    assert_eq!(z.enter(Party::Pedestrian, 5, 30.0), None);
}

#[test]
fn ttc_hand_computed() {
    // 車：距區 20 m、10 m/s、長 4.5、區長 4 → 占用 [2.0, 2.85] s。
    let car = Approach {
        distance_m: 20.0,
        speed: 10.0,
        length_m: 4.5,
        zone_m: 4.0,
    };
    // 行人：距區 2.4 m、1.2 m/s、直徑 0.5、區寬 1.8 → 占用 [2.0, 3.92] s。
    let ped = Approach {
        distance_m: 2.4,
        speed: 1.2,
        length_m: 0.5,
        zone_m: 1.8,
    };
    assert!((ttc(car, ped).unwrap() - 2.0).abs() < 1e-12);
    // 行人晚到：占用 [5.0, ...] 與車不重疊。
    assert_eq!(
        ttc(
            car,
            Approach {
                distance_m: 6.0,
                ..ped
            }
        ),
        None
    );
    // 行人已在區內、車 2 s 後到，行人那時還沒走完。
    let inside = Approach {
        distance_m: -0.1,
        speed: 0.5,
        ..ped
    };
    assert!((ttc(car, inside).unwrap() - 2.0).abs() < 1e-12);
    // 靜止者不會造成有限 TTC。
    assert_eq!(ttc(Approach { speed: 0.0, ..car }, ped), None);
}

fn turning_scenario(lpi: f64) -> Scenario {
    let mut sc = Scenario {
        seed: 5,
        duration_s: 900.0,
        ..Scenario::default()
    };
    sc.demand.forward.turning_vph = 900.0;
    sc.demand.backward.turning_vph = 900.0;
    sc.demand.pedestrian.from_near_per_h = 0.0;
    sc.demand.pedestrian.from_far_per_h = 0.0;
    sc.signal.lpi_s = lpi;
    sc
}

/// 每次轉彎車越過停止線時，距本週期行人綠燈起點的秒數。
fn turn_entry_offsets(lpi: f64) -> Vec<f64> {
    let sc = turning_scenario(lpi);
    let mut sim = Simulation::new(&preset("khh-20m-before"), &sc).unwrap();
    let lanes = sim.network().lanes.clone();
    let mut walk_start = None;
    let mut out = Vec::new();
    while !sim.is_finished() {
        let (phase, t) = (sim.phase(), sim.time_s());
        if phase == Phase::Walk {
            walk_start.get_or_insert(t);
        } else if phase == Phase::VehicleGreen {
            walk_start = None;
        }
        let before: Vec<(u64, f64)> = sim.vehicles().map(|v| (v.id, v.s)).collect();
        sim.step();
        for v in sim.vehicles() {
            let lane = &lanes[v.lane];
            let old = before.iter().find(|b| b.0 == v.id).map_or(0.0, |b| b.1);
            if lane.movement == Movement::Turn && old <= lane.stop_line_s && v.s > lane.stop_line_s
            {
                out.push(t - walk_start.expect("轉彎車只能在行人時相越線"));
            }
        }
    }
    out
}

#[test]
fn lpi_delays_turning_vehicles() {
    let without = turn_entry_offsets(0.0);
    let with = turn_entry_offsets(6.0);
    assert!(!without.is_empty() && !with.is_empty());
    assert!(
        without.iter().any(|&o| o < 6.0),
        "沒有早開時應有車在前 6 秒進入"
    );
    assert!(with.iter().all(|&o| o >= 6.0 - 1e-9), "{with:?}");
}

#[test]
fn refuge_island_makes_crossing_two_stage() {
    let sc = |walk: f64| {
        let mut s = Scenario {
            duration_s: 600.0,
            ..Scenario::default()
        };
        s.signal.walk_s = walk;
        s.signal.ped_clearance_s = 0.0;
        s
    };
    // 回傳（穿越段數, 車輛綠燈期間在庇護島等待的觀測次數）。
    let run = |d: &StreetDesign| {
        let mut sim = Simulation::new(d, &sc(8.0)).unwrap();
        let mut waiting = 0;
        while !sim.is_finished() {
            sim.step();
            if sim.phase() == Phase::VehicleGreen {
                waiting += sim
                    .pedestrians()
                    .filter(|p| p.state == PedState::AtRefuge)
                    .count();
            }
        }
        (
            sim.network().crossing_stages(),
            waiting,
            sim.summary(&Thresholds::default()),
        )
    };
    let (stages, waiting, s) = run(&preset("khh-20m-after"));
    assert_eq!(stages, 2);
    assert!(waiting > 0 && s.refuge_arrivals > 0);
    let (stages, waiting, s) = run(&preset("khh-20m-before"));
    assert_eq!(stages, 1);
    assert_eq!((waiting, s.refuge_arrivals), (0, 0));
    // 1.5 m 剛好可停等；門檻調高後同一座島就不能停等。
    let mut narrow = preset("khh-20m-after");
    narrow
        .segments
        .iter_mut()
        .filter(|s| s.kind == K::RefugeIsland)
        .for_each(|s| s.width_m = 1.5);
    assert_eq!(run(&narrow).0, 2);
    let mut strict = sc(8.0);
    strict.usable_refuge_min_m = 1.8;
    let sim = Simulation::new(&narrow, &strict).unwrap();
    assert_eq!(sim.network().crossing_stages(), 1);
}

#[test]
fn lane_direction_rule() {
    let dirs = |d: &StreetDesign, sc: &Scenario| -> Vec<Direction> {
        Simulation::new(d, sc)
            .unwrap()
            .network()
            .lanes
            .iter()
            .map(|l| l.direction)
            .collect()
    };
    use Direction::{Backward as B, Forward as F};
    let before = preset("khh-20m-before");
    let mut sc = Scenario::default();
    assert_eq!(dirs(&before, &sc), [B, B, F, F]);
    sc.traffic_side = TrafficSide::Left;
    assert_eq!(dirs(&before, &sc), [F, F, B, B]);
    sc.direction_overrides.insert("s3".into(), B);
    assert_eq!(dirs(&before, &sc), [B, F, B, B]);
    // 非對稱斷面：以庇護島分向，而不是幾何中點。
    let skew = design(&[
        (K::MotorLane, 3.0),
        (K::RefugeIsland, 2.0),
        (K::MotorLane, 3.0),
        (K::MotorLane, 3.0),
    ]);
    assert_eq!(dirs(&skew, &Scenario::default()), [B, F, F]);
    // 單一車道為單行道。
    assert_eq!(
        dirs(&design(&[(K::MotorLane, 3.0)]), &Scenario::default()),
        [F]
    );
}

#[test]
fn bus_dwells_in_bay_or_in_lane() {
    let mut sc = Scenario {
        duration_s: 600.0,
        bus_stop_before_line_m: Some(30.0),
        ..Scenario::default()
    };
    sc.demand.forward.bus_vph = 60.0;
    sc.demand.backward.bus_vph = 60.0;
    let observe = |d: &StreetDesign| {
        let mut sim = Simulation::new(d, &sc).unwrap();
        let (mut bay, mut stopped_in_lane) = (0, 0);
        while !sim.is_finished() {
            sim.step();
            let green = sim.phase() == Phase::VehicleGreen;
            for v in sim.vehicles() {
                if v.in_bay {
                    bay += 1;
                } else if green && v.kind == VehicleKind::Bus && v.speed == 0.0 && v.s < 70.0 {
                    stopped_in_lane += 1;
                }
            }
        }
        (bay, stopped_in_lane)
    };
    let (bay, _) = observe(&preset("khh-20m-before"));
    assert!(bay > 0, "有臨停彎時公車應停進彎內");
    let (bay, in_lane) = observe(&preset("jp-fukuoka-20m"));
    assert_eq!(bay, 0);
    assert!(in_lane > 0, "沒有臨停彎時公車應停在車道上");
}

#[test]
fn curb_blockage_only_without_curb_zone() {
    let mut sc = Scenario {
        duration_s: 600.0,
        curb_blockage_per_h: 60.0,
        ..Scenario::default()
    };
    sc.demand.forward.turning_vph = 0.0;
    let events = |d: &StreetDesign| {
        let mut sim = Simulation::new(d, &sc).unwrap();
        sim.run();
        sim.summary(&Thresholds::default()).blockage_events
    };
    assert_eq!(events(&preset("khh-20m-before")), 0);
    assert!(events(&preset("nl-crow-20m")) > 0);
}

#[test]
fn violators_only_cross_on_red_when_enabled() {
    let mut sc = Scenario {
        duration_s: 600.0,
        ..Scenario::default()
    };
    let run = |sc: &Scenario| {
        let mut sim = Simulation::new(&preset("khh-20m-after"), sc).unwrap();
        sim.run();
        sim.summary(&Thresholds::default())
    };
    assert_eq!(run(&sc).pedestrian_violations, 0);
    sc.demand.pedestrian.violation_share = 0.5;
    assert!(run(&sc).pedestrian_violations > 0);
}

#[test]
fn thresholds_are_parameters() {
    let mut sim = Simulation::new(&preset("khh-30m-lrt"), &busy(3)).unwrap();
    sim.run();
    let loose = sim.summary(&Thresholds {
        pet_s: 100.0,
        ttc_s: 1000.0,
    });
    let none = sim.summary(&Thresholds {
        pet_s: 0.0,
        ttc_s: 0.0,
    });
    assert_eq!(loose.dangerous_pet, loose.pet_events);
    assert_eq!(loose.dangerous_ttc, loose.ttc_encounters);
    assert_eq!((none.dangerous_pet, none.dangerous_ttc), (0, 0));
    assert_eq!(sim.pet_samples().len() as u64, loose.pet_events);
}

#[test]
fn snapshot_has_fixed_stride() {
    let mut sim = Simulation::new(&preset("khh-20m-after"), &busy(1)).unwrap();
    for _ in 0..600 {
        sim.step();
    }
    let mut out = Vec::new();
    sim.snapshot_into(&mut out);
    assert!(!out.is_empty());
    assert_eq!(out.len() % streetlab_core::SNAPSHOT_STRIDE, 0);
}

#[test]
fn invalid_designs_are_rejected() {
    let ok = r#"{"name":"a","rowWidthM":8,"segments":[{"id":"x","kind":"motor-lane","widthM":3}]}"#;
    assert!(StreetDesign::from_json(ok).is_ok());
    for (from, to) in [
        (r#""name":"a""#, r#""name":"""#),
        (r#""rowWidthM":8"#, r#""rowWidthM":7.9"#),
        (r#""rowWidthM":8"#, r#""rowWidthM":40.1"#),
        (r#""id":"x""#, r#""id":"""#),
        (r#""widthM":3"#, r#""widthM":0.4"#),
        (r#""widthM":3"#, r#""widthM":12.5"#),
        ("motor-lane", "monorail"),
        (r#"[{"id":"x","kind":"motor-lane","widthM":3}]"#, "[]"),
    ] {
        assert!(
            StreetDesign::from_json(&ok.replace(from, to)).is_err(),
            "{to}"
        );
    }
    let mut d = design(&[(K::MotorLane, 3.0); 25]);
    assert!(matches!(d.validate(), Err(SimError::InvalidDesign(_))));
    d.segments.truncate(24);
    assert!(d.validate().is_ok());
    d.segments[0].width_m = f64::NAN;
    assert!(d.validate().is_err());
    // name 以 UTF-16 長度計。
    d.segments[0].width_m = 3.0;
    d.name = "街".repeat(80);
    assert!(d.validate().is_ok());
    d.name = "街".repeat(81);
    assert!(d.validate().is_err());
}

#[test]
fn unsimulatable_and_invalid_scenarios() {
    let walk_only = design(&[(K::Sidewalk, 4.0), (K::Sidewalk, 4.0)]);
    let no_lane = design(&[(K::Sidewalk, 4.0), (K::LrtLane, 3.5)]);
    for d in [walk_only, no_lane] {
        assert!(matches!(
            Simulation::new(&d, &Scenario::default()),
            Err(SimError::Unsimulatable(_))
        ));
    }
    let bad = [
        r#"{"dtS":0}"#,
        r#"{"signal":{"walkS":10,"lpiS":11}}"#,
        r#"{"demand":{"forward":{"carVph":-1}}}"#,
        r#"{"busStopBeforeLineM":500}"#,
        r#"{"unknownField":1}"#,
    ];
    for json in bad {
        assert!(Scenario::from_json(json).is_err(), "{json}");
    }
    let sc = Scenario::from_json(
        r#"{"seed":9,"trafficSide":"left","directionOverrides":{"s1":"backward"}}"#,
    )
    .unwrap();
    assert_eq!((sc.seed, sc.traffic_side), (9, TrafficSide::Left));
}
