const PREFIX = 'pf_';

export const Storage = {
  get(key: string): string | null {
    try {
      return localStorage.getItem(PREFIX + key);
    } catch {
      return null;
    }
  },

  set(key: string, value: string): void {
    try {
      localStorage.setItem(PREFIX + key, value);
    } catch { /* noop */ }
  },

  getNumber(key: string, fallback = 0): number {
    const val = this.get(key);
    return val !== null ? Number(val) : fallback;
  },

  setNumber(key: string, value: number): void {
    this.set(key, String(value));
  },

  getBool(key: string, fallback = false): boolean {
    const val = this.get(key);
    return val !== null ? val === 'true' : fallback;
  },

  setBool(key: string, value: boolean): void {
    this.set(key, String(value));
  },

  getHighScore(gameId: string): number {
    return this.getNumber(`highscore_${gameId}`);
  },

  setHighScore(gameId: string, score: number): void {
    const current = this.getHighScore(gameId);
    if (score > current) {
      this.setNumber(`highscore_${gameId}`, score);
    }
  },

  getTotalGamesPlayed(): number {
    return this.getNumber('total_games_played');
  },

  incrementGamesPlayed(): number {
    const count = this.getTotalGamesPlayed() + 1;
    this.setNumber('total_games_played', count);
    return count;
  },

  hasRemovedAds(): boolean {
    return this.getBool('ads_removed');
  },

  getCoins(): number {
    return this.getNumber('coins');
  },

  addCoins(amount: number): number {
    const total = this.getCoins() + amount;
    this.setNumber('coins', total);
    return total;
  },
};
