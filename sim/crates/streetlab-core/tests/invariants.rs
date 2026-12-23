//! 長時間、多種子的不變量：守恆、不重疊、無負速度、紅燈不越線。

mod common;

use common::{busy, preset, presets, run_checked};
use streetlab_core::{Scenario, Simulation, StreetDesign, Thresholds};

fn check(design: &StreetDesign, sc: &Scenario, label: &str) {
    let mut sim = Simulation::new(design, sc).unwrap();
    let crossings = run_checked(&mut sim);
    let s = sim.summary(&Thresholds::default());
    assert!(crossings > 0, "{label}: 沒有任何車通過停止線");
    assert!(
        s.vehicles_exited > 0 && s.pedestrians_exited > 0,
        "{label}: {s:?}"
    );
    assert_eq!(s.red_entries, 0, "{label}");
    if sc.demand.pedestrian.violation_share == 0.0 {
        assert_eq!(s.collisions, 0, "{label}: 守法情境不應有碰撞");
    }
    assert_eq!(s.gap_clamps, 0, "{label}: 跟車模型需要靠硬性截斷才不重疊");
}

#[test]
fn all_presets_run() {
    for p in presets() {
        check(&p.design, &Scenario::default(), &p.preset_id);
        check(&p.design, &busy(1), &p.preset_id);
    }
    assert_eq!(presets().len(), 6);
}

#[test]
fn many_seeds_under_stress() {
    let ids = [
        "khh-20m-before",
        "khh-20m-after",
        "khh-30m-lrt",
        "nl-crow-20m",
    ];
    for id in ids {
        for seed in 100..112 {
            check(&preset(id), &busy(seed), &format!("{id} seed {seed}"));
        }
    }
}

#[test]
fn one_hour_run_and_edge_signals() {
    let mut sc = busy(7);
    sc.duration_s = 3600.0;
    check(&preset("khh-30m-lrt"), &sc, "一小時");
    // 最短黃燈、無全紅、幾乎沒有清道時間。
    sc.duration_s = 600.0;
    sc.speed_limit_kmh = 70.0;
    sc.signal.yellow_s = 2.0;
    sc.signal.all_red_before_walk_s = 0.0;
    sc.signal.all_red_after_walk_s = 0.0;
    sc.signal.ped_clearance_s = 0.0;
    sc.signal.walk_s = 3.0;
    sc.signal.lpi_s = 1.0;
    check(&preset("khh-20m-before"), &sc, "短黃燈");
}

/// 曾發生：壅塞時旁邊車道一直有車，公車永遠併不回去。
#[test]
fn bus_in_bay_is_not_starved_when_oversaturated() {
    for seed in 0..6 {
        let mut sim = Simulation::new(&preset("khh-20m-after"), &busy(seed)).unwrap();
        let mut entered = std::collections::BTreeMap::new();
        let mut seen = false;
        while !sim.is_finished() {
            sim.step();
            let t = sim.time_s();
            for v in sim.vehicles().filter(|v| v.in_bay) {
                seen = true;
                let since = *entered.entry(v.id).or_insert(t);
                // 停靠 20 s，加上最多兩個號誌週期的等待。
                assert!(
                    t - since < 20.0 + 2.0 * 74.0,
                    "seed {seed}: 公車 {} 卡在彎內",
                    v.id
                );
            }
        }
        assert!(seen);
    }
}
