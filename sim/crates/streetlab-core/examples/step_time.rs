//! 約 300 個混合 agent 時的單步耗時。
//! `cargo run --release -j 4 -p streetlab-core --example step_time`

use std::time::Instant;

use streetlab_core::{Scenario, Segment, SegmentKind as K, Simulation, StreetDesign};

fn main() {
    let kinds = [
        (K::Sidewalk, 3.0),
        (K::MotorLane, 3.0),
        (K::MotorLane, 3.0),
        (K::MotorLane, 3.0),
        (K::RefugeIsland, 2.0),
        (K::MotorLane, 3.0),
        (K::MotorLane, 3.0),
        (K::MotorLane, 3.0),
        (K::Sidewalk, 3.0),
    ];
    let design = StreetDesign {
        name: "效能測試".into(),
        row_width_m: 26.0,
        segments: kinds
            .iter()
            .enumerate()
            .map(|(i, &(kind, width_m))| Segment {
                id: format!("s{i}"),
                kind,
                width_m,
            })
            .collect(),
    };
    let mut sc = Scenario {
        road_length_m: 600.0,
        duration_s: 3600.0,
        ..Scenario::default()
    };
    for d in [&mut sc.demand.forward, &mut sc.demand.backward] {
        d.car_vph = 1500.0;
        d.motorcycle_vph = 1800.0;
        d.bus_vph = 30.0;
        d.turning_vph = 200.0;
    }
    sc.demand.pedestrian.from_near_per_h = 2400.0;
    sc.demand.pedestrian.from_far_per_h = 2400.0;

    let mut sim = Simulation::new(&design, &sc).expect("合法情境");
    let mut warm = 0;
    while warm < 3000 {
        sim.step();
        warm += 1;
    }
    let steps = 6000;
    let (mut times, mut agents, mut min_agents) = (Vec::with_capacity(steps), 0usize, usize::MAX);
    for _ in 0..steps {
        let start = Instant::now();
        sim.step();
        times.push(start.elapsed().as_secs_f64() * 1000.0);
        let n = sim.vehicles().count() + sim.pedestrians().count();
        agents += n;
        min_agents = min_agents.min(n);
    }
    let mean = times.iter().sum::<f64>() / steps as f64;
    times.sort_by(f64::total_cmp);
    println!(
        "agents 平均 {} (最少 {min_agents})；單步 ms：平均 {mean:.3}、p99 {:.3}、最長 {:.3}（目標 < 4）",
        agents / steps,
        times[steps * 99 / 100],
        times[steps - 1]
    );
}
