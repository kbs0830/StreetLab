#![allow(dead_code)]

use serde::Deserialize;
use streetlab_core::{Movement, Phase, Scenario, SegmentKind, Simulation, StreetDesign};

#[derive(Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct Preset {
    pub preset_id: String,
    pub design: StreetDesign,
}

/// `src/domain/presets.ts` 的六個模板（手動同步）。
pub fn presets() -> Vec<Preset> {
    serde_json::from_str(include_str!("../fixtures/presets.json")).unwrap()
}

pub fn preset(id: &str) -> StreetDesign {
    presets()
        .into_iter()
        .find(|p| p.preset_id == id)
        .unwrap()
        .design
}

pub fn design(parts: &[(SegmentKind, f64)]) -> StreetDesign {
    StreetDesign {
        name: "測試".into(),
        row_width_m: 20.0,
        segments: parts
            .iter()
            .enumerate()
            .map(|(i, &(kind, width_m))| streetlab_core::Segment {
                id: format!("s{i}"),
                kind,
                width_m,
            })
            .collect(),
    }
}

/// 把各種干擾都打開的壓力情境。
pub fn busy(seed: u64) -> Scenario {
    let mut sc = Scenario {
        seed,
        duration_s: 600.0,
        ..Scenario::default()
    };
    for d in [&mut sc.demand.forward, &mut sc.demand.backward] {
        d.car_vph = 700.0;
        d.motorcycle_vph = 700.0;
        d.bus_vph = 40.0;
        d.turning_vph = 150.0;
    }
    sc.demand.pedestrian.from_near_per_h = 600.0;
    sc.demand.pedestrian.from_far_per_h = 600.0;
    sc.demand.pedestrian.violation_share = 0.1;
    sc.bus_stop_before_line_m = Some(30.0);
    sc.curb_blockage_per_h = 20.0;
    sc.signal.lpi_s = 4.0;
    sc
}

/// 每一步都從外部檢查不變量，回傳觀察到的越停止線次數。
pub fn run_checked(sim: &mut Simulation) -> u64 {
    let mut crossings = 0;
    while !sim.is_finished() {
        let phase = sim.phase();
        let before: std::collections::BTreeMap<u64, (usize, f64)> =
            sim.vehicles().map(|v| (v.id, (v.lane, v.s))).collect();
        sim.step();
        let lanes = sim.network().lanes.clone();
        let mut per_lane = vec![Vec::new(); lanes.len()];
        for v in sim.vehicles() {
            assert!(v.speed >= 0.0, "負速度 {} @ {}", v.speed, sim.time_s());
            assert!(v.s.is_finite());
            if !v.in_bay {
                per_lane[v.lane].push((v.s, v.length_m));
            }
            let line = lanes[v.lane].stop_line_s;
            let (old_lane, old) = before.get(&v.id).copied().unwrap_or((v.lane, 0.0));
            // 停止線前 10 m 起到整車離開行穿線前不可換道（否則會側撞行人）。
            assert!(
                old_lane == v.lane
                    || old <= lanes[old_lane].stop_line_s - 10.0
                    || old - v.length_m > lanes[old_lane].crosswalk_end_s,
                "行穿線區內換道：車 {} s={old}",
                v.id
            );
            if old <= line && v.s > line {
                crossings += 1;
                let ok = match lanes[v.lane].movement {
                    Movement::Through => {
                        matches!(phase, Phase::VehicleGreen | Phase::VehicleYellow)
                    }
                    Movement::Turn => matches!(phase, Phase::Walk | Phase::PedClearance),
                };
                assert!(
                    ok,
                    "紅燈越線：車 {} 時相 {phase:?} t={}",
                    v.id,
                    sim.time_s()
                );
            }
        }
        for lane in &mut per_lane {
            lane.sort_by(|a, b| b.0.total_cmp(&a.0));
            for w in lane.windows(2) {
                let gap = w[0].0 - w[0].1 - w[1].0;
                assert!(gap >= -1e-9, "車輛重疊 {gap} @ {}", sim.time_s());
            }
        }
        for c in [sim.vehicle_conservation(), sim.pedestrian_conservation()] {
            assert_eq!(
                c.spawned,
                c.present + c.exited,
                "守恆失敗 @ {}",
                sim.time_s()
            );
        }
    }
    crossings
}
