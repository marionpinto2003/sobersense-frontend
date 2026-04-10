export let lastSpeechImpairedProb: number | null = null;
export let lastGaitImpairedProb: number | null = null;

export const setSpeechImpairedProb = (value: number) => {
  lastSpeechImpairedProb = value;
};

export const setGaitImpairedProb = (value: number) => {
  lastGaitImpairedProb = value;
};
