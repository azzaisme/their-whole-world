// Memory state. Deliberately small: chapter index, completed milestones, two or three memory
// choices, and the hospital variant. No morality or relationship scores, ever.
// Saved at each chapter boundary, which is the checkpoint.

const KEY = 'twww.memory.v1';

export class Memory {
    constructor() {
        this.gen = 0; // which generation is the parent; survives reset()
        this.reset();
    }

    reset() {
        this.chapter = 1;
        this.milestones = new Set();
        this.choices = {}; // e.g. { crayonColours: ['yellow', 'blue'], keptObject: 'drawing' }
        this.hospitalVariant = null; // 'mother' | 'father'
    }

    record(key, value = true) {
        if (value === true) this.milestones.add(key);
        else this.choices[key] = value;
    }

    has(key) {
        return this.milestones.has(key);
    }

    checkpoint(chapter) {
        this.chapter = chapter;
        localStorage.setItem(KEY, JSON.stringify({ chapter, milestones: [...this.milestones], choices: this.choices, hospitalVariant: this.hospitalVariant, gen: this.gen }));
    }

    /** Forget the saved journey entirely (Begin again). */
    clear() {
        localStorage.removeItem(KEY);
        this.gen = 0;
        this.reset();
    }

    load() {
        try {
            const d = JSON.parse(localStorage.getItem(KEY));
            if (!d) return false;
            // A save from anywhere else (an old build, a hand edit) can't strand the player.
            this.chapter = Number.isInteger(d.chapter) && d.chapter >= 1 && d.chapter <= 8 ? d.chapter : 1;
            this.milestones = new Set(d.milestones);
            this.choices = d.choices ?? {};
            this.hospitalVariant = d.hospitalVariant ?? null;
            this.gen = Number.isInteger(d.gen) && d.gen >= 0 ? d.gen : 0;
            return true;
        } catch {
            return false;
        }
    }
}
