/** 所有音效的 jsfxr 參數（沒寫的欄位用 BASE 的預設值）。想調音色改這裡就好，可先在 https://sfxr.me 試聽。 */

const SQUARE = 0
const SAW = 1
const SINE = 2
const NOISE = 3

const BASE = {
  oldParams: true,
  wave_type: SQUARE,
  p_env_attack: 0,
  p_env_sustain: 0.3,
  p_env_punch: 0,
  p_env_decay: 0.4,
  p_base_freq: 0.3,
  p_freq_limit: 0,
  p_freq_ramp: 0,
  p_freq_dramp: 0,
  p_vib_strength: 0,
  p_vib_speed: 0,
  p_arp_mod: 0,
  p_arp_speed: 0,
  p_duty: 0,
  p_duty_ramp: 0,
  p_repeat_speed: 0,
  p_pha_offset: 0,
  p_pha_ramp: 0,
  p_lpf_freq: 1,
  p_lpf_ramp: 0,
  p_lpf_resonance: 0,
  p_hpf_freq: 0,
  p_hpf_ramp: 0,
  sound_vol: 0.25,
  sample_rate: 44100,
  sample_size: 8,
}

export type SoundParams = typeof BASE

export interface Sound {
  params: SoundParams
  /** 同一個音效兩次播放的最短間隔（秒）；持續型技能每幀呼叫，靠它排出節奏 */
  gap: number
}

const s = (params: Partial<SoundParams>, gap = 0.05): Sound => ({
  params: { ...BASE, ...params },
  gap,
})

/** 警徽碎片、極光碎片、劇情裡拿到碎片共用 */
const shard = s({
  wave_type: SINE,
  p_base_freq: 0.55,
  p_env_sustain: 0.25,
  p_env_decay: 0.5,
  p_arp_mod: 0.35,
  p_arp_speed: 0.55,
  p_repeat_speed: 0.45,
})

export const SOUNDS = {
  // ── 移動 ──
  jump: s({
    p_base_freq: 0.3,
    p_freq_ramp: 0.18,
    p_env_sustain: 0.12,
    p_env_decay: 0.18,
    p_duty: 0.5,
    sound_vol: 0.18,
  }),
  flap: s({
    wave_type: NOISE,
    p_base_freq: 0.22,
    p_env_attack: 0.08,
    p_env_sustain: 0.08,
    p_env_decay: 0.16,
    p_lpf_freq: 0.45,
  }),
  land: s({
    wave_type: NOISE,
    p_base_freq: 0.12,
    p_freq_ramp: -0.2,
    p_env_sustain: 0.04,
    p_env_decay: 0.14,
    p_lpf_freq: 0.3,
  }),
  slide: s({
    wave_type: NOISE,
    p_base_freq: 0.45,
    p_freq_ramp: -0.08,
    p_env_attack: 0.05,
    p_env_sustain: 0.2,
    p_env_decay: 0.3,
    p_hpf_freq: 0.15,
    sound_vol: 0.18,
  }),
  // ── 套索與帽子 ──
  lassoThrow: s({
    wave_type: SAW,
    p_base_freq: 0.22,
    p_freq_ramp: 0.22,
    p_env_sustain: 0.1,
    p_env_decay: 0.22,
    p_vib_strength: 0.3,
    p_vib_speed: 0.6,
    p_lpf_freq: 0.55,
  }),
  lassoHit: s({
    p_base_freq: 0.42,
    p_env_sustain: 0.04,
    p_env_punch: 0.5,
    p_env_decay: 0.14,
    p_duty: 0.3,
  }),
  lassoBack: s({
    wave_type: SAW,
    p_base_freq: 0.34,
    p_freq_ramp: -0.22,
    p_env_sustain: 0.08,
    p_env_decay: 0.16,
    p_lpf_freq: 0.5,
    sound_vol: 0.18,
  }),
  hatIn: s({
    p_base_freq: 0.28,
    p_freq_ramp: 0.3,
    p_env_sustain: 0.1,
    p_env_punch: 0.3,
    p_env_decay: 0.2,
    p_duty: 0.6,
    p_arp_mod: 0.25,
    p_arp_speed: 0.6,
  }),
  spit: s({
    p_base_freq: 0.65,
    p_freq_ramp: -0.3,
    p_freq_limit: 0.2,
    p_env_sustain: 0.1,
    p_env_decay: 0.2,
    p_duty: 0.4,
    sound_vol: 0.18,
  }),
  swallow: s({
    wave_type: SINE,
    p_base_freq: 0.36,
    p_freq_ramp: -0.24,
    p_env_sustain: 0.15,
    p_env_decay: 0.25,
    p_repeat_speed: 0.6,
    sound_vol: 0.35,
  }),
  // ── 能力（名稱 = ability id）──
  fire: s(
    {
      wave_type: NOISE,
      p_base_freq: 0.2,
      p_env_attack: 0.1,
      p_env_sustain: 0.2,
      p_env_decay: 0.25,
      p_vib_strength: 0.4,
      p_vib_speed: 0.55,
      p_lpf_freq: 0.5,
      sound_vol: 0.2,
    },
    0.18,
  ),
  ice: s({
    wave_type: SINE,
    p_base_freq: 0.75,
    p_freq_ramp: -0.12,
    p_env_sustain: 0.2,
    p_env_decay: 0.35,
    p_repeat_speed: 0.7,
    p_pha_offset: 0.2,
    sound_vol: 0.3,
  }),
  thunder: s({
    wave_type: NOISE,
    p_base_freq: 0.55,
    p_freq_ramp: -0.25,
    p_env_sustain: 0.18,
    p_env_punch: 0.5,
    p_env_decay: 0.3,
    p_pha_offset: -0.3,
    p_repeat_speed: 0.65,
  }),
  sharpshooter: s({
    p_base_freq: 0.5,
    p_freq_ramp: -0.45,
    p_env_sustain: 0.06,
    p_env_punch: 0.4,
    p_env_decay: 0.15,
    p_duty: 0.2,
  }),
  whirlwind: s(
    {
      wave_type: NOISE,
      p_base_freq: 0.3,
      p_freq_ramp: 0.15,
      p_env_attack: 0.15,
      p_env_sustain: 0.15,
      p_env_decay: 0.25,
      p_lpf_freq: 0.35,
      p_lpf_resonance: 0.4,
    },
    0.2,
  ),
  hardhat: s({
    wave_type: NOISE,
    p_base_freq: 0.16,
    p_freq_ramp: -0.15,
    p_env_attack: 0.18, // 對上舉起 → 敲下的時間
    p_env_sustain: 0.12,
    p_env_punch: 0.6,
    p_env_decay: 0.25,
  }),
  bomb: s({
    p_base_freq: 0.2,
    p_freq_ramp: 0.12,
    p_env_sustain: 0.14,
    p_env_decay: 0.22,
    p_duty: 0.6,
    p_vib_strength: 0.4,
    p_vib_speed: 0.5,
  }),
  umbrella: s({
    wave_type: SINE,
    p_base_freq: 0.24,
    p_freq_ramp: 0.3,
    p_env_sustain: 0.08,
    p_env_punch: 0.5,
    p_env_decay: 0.18,
    sound_vol: 0.35,
  }),
  // ── 受傷與收集 ──
  hurt: s({
    wave_type: SAW,
    p_base_freq: 0.34,
    p_freq_ramp: -0.35,
    p_env_sustain: 0.1,
    p_env_decay: 0.25,
  }),
  death: s({
    p_base_freq: 0.36,
    p_freq_ramp: -0.14,
    p_env_sustain: 0.35,
    p_env_decay: 0.55,
    p_vib_strength: 0.35,
    p_vib_speed: 0.35,
    p_duty: 0.3,
  }),
  star: s({
    p_base_freq: 0.62,
    p_env_sustain: 0.05,
    p_env_punch: 0.4,
    p_env_decay: 0.3,
    p_arp_mod: 0.4,
    p_arp_speed: 0.55,
    p_duty: 0.5,
    sound_vol: 0.15,
  }),
  fish: s({
    wave_type: SINE,
    p_base_freq: 0.34,
    p_freq_ramp: 0.2,
    p_env_sustain: 0.2,
    p_env_decay: 0.3,
    p_repeat_speed: 0.6,
    sound_vol: 0.35,
  }),
  shard,
  get_shard: shard,
  aurora_flicker: s({
    wave_type: SINE,
    p_base_freq: 0.5,
    p_env_attack: 0.25,
    p_env_sustain: 0.3,
    p_env_decay: 0.45,
    p_vib_strength: 0.5,
    p_vib_speed: 0.45,
    sound_vol: 0.3,
  }),
  // ── 關卡與 BOSS ──
  /** 進出 W7 反轉區 */
  mirror: s({
    wave_type: SINE,
    p_base_freq: 0.5,
    p_freq_ramp: -0.25,
    p_env_sustain: 0.12,
    p_env_decay: 0.25,
    p_vib_strength: 0.5,
    p_vib_speed: 0.6,
  }),
  /** 限時房間最後五秒的滴答 */
  tick: s({ p_base_freq: 0.6, p_env_sustain: 0.02, p_env_decay: 0.08, p_duty: 0.3 }, 0.5),
  door: s({
    p_base_freq: 0.18,
    p_freq_ramp: 0.1,
    p_env_sustain: 0.18,
    p_env_decay: 0.3,
    p_repeat_speed: 0.55,
    p_lpf_freq: 0.5,
  }),
  checkpoint: s({
    p_base_freq: 0.4,
    p_env_sustain: 0.25,
    p_env_decay: 0.4,
    p_arp_mod: 0.3,
    p_arp_speed: 0.45,
    p_duty: 0.5,
    sound_vol: 0.18,
  }),
  bossHit: s({
    wave_type: NOISE,
    p_base_freq: 0.25,
    p_freq_ramp: -0.35,
    p_env_sustain: 0.08,
    p_env_punch: 0.5,
    p_env_decay: 0.22,
  }),
  bossBoom: s({
    wave_type: NOISE,
    p_base_freq: 0.1,
    p_env_sustain: 0.4,
    p_env_punch: 0.7,
    p_env_decay: 0.7,
    p_vib_strength: 0.3,
    p_vib_speed: 0.3,
    p_repeat_speed: 0.4,
    sound_vol: 0.3,
  }),
  // ── 選單 ──
  menuMove: s({
    p_base_freq: 0.45,
    p_env_sustain: 0.03,
    p_env_decay: 0.08,
    p_duty: 0.5,
    p_hpf_freq: 0.1,
    sound_vol: 0.1,
  }),
  menuConfirm: s({
    p_base_freq: 0.5,
    p_env_sustain: 0.08,
    p_env_decay: 0.2,
    p_arp_mod: 0.3,
    p_arp_speed: 0.55,
    p_duty: 0.5,
    sound_vol: 0.15,
  }),
} satisfies Record<string, Sound>

export type SfxName = keyof typeof SOUNDS
