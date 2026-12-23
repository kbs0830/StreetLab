mod common;

use common::{busy, preset};
use streetlab_core::{Scenario, Simulation};

fn hashes(sc: &Scenario) -> Vec<u64> {
    let mut sim = Simulation::new(&preset("khh-30m-lrt"), sc).unwrap();
    (0..6000)
        .filter_map(|i| {
            sim.step();
            (i % 500 == 499).then(|| sim.state_hash())
        })
        .collect()
}

#[test]
fn same_seed_same_hash_at_every_checkpoint() {
    assert_eq!(hashes(&busy(11)), hashes(&busy(11)));
}

#[test]
fn different_seeds_differ() {
    let a = hashes(&busy(11));
    let b = hashes(&busy(12));
    assert!(a.iter().zip(&b).all(|(x, y)| x != y));
}

#[test]
fn signal_change_keeps_arrival_sequence() {
    let spawned = |green: f64| {
        let mut sc = busy(4);
        sc.signal.vehicle_green_s = green;
        let mut sim = Simulation::new(&preset("khh-20m-before"), &sc).unwrap();
        sim.run();
        (
            sim.vehicle_conservation().spawned,
            sim.pedestrian_conservation().spawned,
        )
    };
    assert_eq!(spawned(30.0), spawned(60.0));
}

/// 鎖定值：不同作業系統（CI 為 Linux）與之後的 WASM 都必須算出同一個指紋。
/// 只有在刻意修改模型或參數時才更新。
#[test]
fn golden_hash() {
    assert_eq!(
        hashes(&busy(2026)).last().copied(),
        Some(14_658_001_256_253_495_150)
    );
}
