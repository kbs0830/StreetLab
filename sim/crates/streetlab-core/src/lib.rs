//! StreetLab 微觀交通模擬核心。
//!
//! 模擬的是「路段中段的號誌化行人穿越道」，結果是模型推算，不是實測。
//! 本 crate 不做任何 I/O，不使用執行緒、系統時間或系統亂數；相同的
//! [`StreetDesign`]、[`Scenario`] 會得到逐位元相同的結果。
//! 參數與假設清單見 `sim/README.md`。
//!
//! ```
//! use streetlab_core::{Scenario, Simulation, StreetDesign, Thresholds};
//!
//! let design = StreetDesign::from_json(
//!     r#"{"name":"示範","rowWidthM":12,"segments":[
//!         {"id":"a","kind":"sidewalk","widthM":2.5},
//!         {"id":"b","kind":"motor-lane","widthM":3},
//!         {"id":"c","kind":"motor-lane","widthM":3},
//!         {"id":"d","kind":"sidewalk","widthM":2.5}]}"#,
//! )
//! .unwrap();
//! let scenario = Scenario { duration_s: 30.0, ..Scenario::default() };
//! let mut sim = Simulation::new(&design, &scenario).unwrap();
//! sim.run();
//! let summary = sim.summary(&Thresholds::default());
//! assert!(summary.time_s >= 30.0);
//! ```

pub mod conflict;
pub mod design;
mod error;
mod hash;
pub mod idm;
pub mod mobil;
pub mod network;
mod pedestrian;
mod rng;
pub mod scenario;
pub mod signal;
mod sim;
pub mod social;
mod vehicle;

pub use design::{Segment, SegmentKind, StreetDesign};
pub use error::SimError;
pub use idm::VehicleKind;
pub use network::{Direction, Lane, Movement, Network};
pub use pedestrian::{PedState, PedView, PedestrianSide};
pub use scenario::{Demand, DirectionDemand, PedestrianDemand, Scenario, TrafficSide};
pub use signal::{Phase, SignalPlan};
pub use sim::{Conservation, SNAPSHOT_STRIDE, Simulation, Summary, Thresholds};
pub use vehicle::VehicleView;
