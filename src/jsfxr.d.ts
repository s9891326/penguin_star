/** jsfxr 沒有附型別，只宣告用到的部分。 */
declare module 'jsfxr' {
  export const sfxr: {
    toWebAudio(params: object, ctx: AudioContext): AudioBufferSourceNode
    toBuffer(params: object): number[]
  }
}
