//! 決定性亂數。每個需求來源用自己的 ChaCha 串流，改號誌或斷面不會改變到達序列。

use rand_chacha::ChaCha8Rng;
use rand_chacha::rand_core::{Rng, SeedableRng};

#[derive(Debug, Clone)]
pub(crate) struct Stream(ChaCha8Rng);

impl Stream {
    pub fn new(seed: u64, stream: u64) -> Self {
        let mut rng = ChaCha8Rng::seed_from_u64(seed);
        rng.set_stream(stream);
        Self(rng)
    }

    /// [0, 1) 的均勻分布。
    pub fn uniform(&mut self) -> f64 {
        (self.0.next_u64() >> 11) as f64 * (1.0 / (1u64 << 53) as f64)
    }
}

/// Poisson 到達過程。
#[derive(Debug, Clone)]
pub(crate) struct Arrivals {
    pub stream: Stream,
    per_second: f64,
    next_t: f64,
}

impl Arrivals {
    pub fn new(seed: u64, stream: u64, per_hour: f64) -> Self {
        let mut a = Self {
            stream: Stream::new(seed, stream),
            per_second: per_hour / 3600.0,
            next_t: 0.0,
        };
        a.next_t = a.gap();
        a
    }

    fn gap(&mut self) -> f64 {
        if self.per_second <= 0.0 {
            return f64::INFINITY;
        }
        -libm::log(1.0 - self.stream.uniform()) / self.per_second
    }

    /// 時間 `t` 之前是否還有一個到達；每呼叫一次消耗一個。
    pub fn due(&mut self, t: f64) -> bool {
        if self.next_t > t {
            return false;
        }
        self.next_t += self.gap();
        true
    }
}
