export class AudioManager {
    private static ctx: AudioContext | null = null;
    private static bgmGain: GainNode | null = null;
    private static sfxGain: GainNode | null = null;
    private static isMuted: boolean = false;
    private static volume: number = 0.4;
    private static ambientInterval: any = null;
    private static ambientOscillators: { osc: OscillatorNode; gain: GainNode }[] = [];
    private static isBgmPlaying: boolean = false;

    static init() {
        // Restore mute state
        const savedMute = localStorage.getItem('1789_audio_muted');
        if (savedMute === 'true') {
            this.isMuted = true;
        }
    }

    private static ensureContext() {
        if (!this.ctx) {
            const AudioContextClass = window.AudioContext || (window as any).webkitAudioContext;
            this.ctx = new AudioContextClass();
            
            // BGM Gain Node
            this.bgmGain = this.ctx.createGain();
            this.bgmGain.gain.value = this.isMuted ? 0 : this.volume * 0.5;
            this.bgmGain.connect(this.ctx.destination);

            // SFX Gain Node
            this.sfxGain = this.ctx.createGain();
            this.sfxGain.gain.value = this.isMuted ? 0 : this.volume;
            this.sfxGain.connect(this.ctx.destination);
        }
        if (this.ctx.state === 'suspended') {
            this.ctx.resume();
        }
    }

    static toggleMute() {
        this.isMuted = !this.isMuted;
        localStorage.setItem('1789_audio_muted', String(this.isMuted));

        if (this.bgmGain) {
            this.bgmGain.gain.value = this.isMuted ? 0 : this.volume * 0.5;
        }
        if (this.sfxGain) {
            this.sfxGain.gain.value = this.isMuted ? 0 : this.volume;
        }
        
        if (this.isMuted) {
            this.stopBGM();
        } else {
            this.playBGM();
        }

        return this.isMuted;
    }

    static playBGM() {
        if (this.isMuted) return;
        this.ensureContext();
        if (this.isBgmPlaying) return;
        this.isBgmPlaying = true;

        if (!this.ctx) return;

        // 1. Create constant low-frequency rumbling (represents the brewing revolution)
        // 55Hz (A1) and 110Hz (A2)
        const freqs = [55, 110];
        freqs.forEach(freq => {
            if (!this.ctx || !this.bgmGain) return;
            const osc = this.ctx.createOscillator();
            const gain = this.ctx.createGain();
            
            osc.type = 'sine';
            osc.frequency.value = freq;
            
            gain.gain.value = freq === 55 ? 0.08 : 0.04;
            
            osc.connect(gain);
            gain.connect(this.bgmGain);
            osc.start();
            this.ambientOscillators.push({ osc, gain });
        });

        // 2. Play generative melancholic classical notes (D minor chord notes)
        // Represents the tragic and epic French Revolution fate
        const notes = [146.83, 174.61, 220.00, 261.63, 293.66]; // D3, F3, A3, C4, D4
        const playNextNote = () => {
            if (this.isMuted || !this.ctx || !this.bgmGain) return;
            
            const freq = notes[Math.floor(Math.random() * notes.length)];
            const osc = this.ctx.createOscillator();
            const gain = this.ctx.createGain();
            const delay = this.ctx.createDelay();
            const delayGain = this.ctx.createGain();

            osc.type = 'triangle'; // Smooth wind/string texture
            osc.frequency.value = freq;

            // Envelope: 1.2s attack, 2.8s decay
            const now = this.ctx.currentTime;
            gain.gain.setValueAtTime(0, now);
            gain.gain.linearRampToValueAtTime(0.12, now + 1.2);
            gain.gain.exponentialRampToValueAtTime(0.0001, now + 4.0);

            // Delay / Echo
            delay.delayTime.value = 0.4;
            delayGain.gain.value = 0.3; // Echo volume

            osc.connect(gain);
            gain.connect(this.bgmGain);

            // Feed into delay
            gain.connect(delay);
            delay.connect(delayGain);
            delayGain.connect(this.bgmGain);
            // Delay feedback loop
            delayGain.connect(delay);

            osc.start(now);
            osc.stop(now + 4.1);
        };

        // Trigger note every 4 seconds
        playNextNote();
        this.ambientInterval = setInterval(playNextNote, 4000);
    }

    static stopBGM() {
        if (this.ambientInterval) {
            clearInterval(this.ambientInterval);
            this.ambientInterval = null;
        }
        this.ambientOscillators.forEach(({ osc }) => {
            try {
                osc.stop();
            } catch (e) {}
        });
        this.ambientOscillators = [];
        this.isBgmPlaying = false;
    }

    static playSFX(name: string) {
        this.ensureContext();
        if (this.isMuted || !this.ctx || !this.sfxGain) return;

        const now = this.ctx.currentTime;
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();

        if (name === 'click') {
            // Mechanical wood block click sound
            osc.type = 'sine';
            osc.frequency.setValueAtTime(450, now);
            osc.frequency.exponentialRampToValueAtTime(80, now + 0.08);

            gain.gain.setValueAtTime(0.4, now);
            gain.gain.linearRampToValueAtTime(0, now + 0.1);

            osc.connect(gain);
            gain.connect(this.sfxGain);
            osc.start(now);
            osc.stop(now + 0.12);
        } else if (name === 'hover') {
            // Very subtle UI tick sound
            osc.type = 'sine';
            osc.frequency.setValueAtTime(880, now);

            gain.gain.setValueAtTime(0.05, now);
            gain.gain.linearRampToValueAtTime(0, now + 0.04);

            osc.connect(gain);
            gain.connect(this.sfxGain);
            osc.start(now);
            osc.stop(now + 0.05);
        }
    }

    static getMuteState() {
        return this.isMuted;
    }
}


