window.CM=window.CM||{};

CM.audio={
  context:null,
  master:null,
  effectsGain:null,
  init(){
    if(this.context)return;
    const AudioContext=window.AudioContext||window.webkitAudioContext;
    if(!AudioContext)return;
    this.context=new AudioContext();
    this.master=this.context.createGain();
    this.effectsGain=this.context.createGain();
    this.effectsGain.connect(this.master);
    this.master.connect(this.context.destination);
    this.setVolume();
  },
  setVolume(){
    if(!this.context)return;
    const enabled=CM.progress?.settings?.effectsEnabled!==false;
    const volume=CM.progress?.settings?.effects||70;
    this.effectsGain.gain.value=enabled?(volume/100)*.42:0;
  },
  unlock(){this.init();if(this.context?.state==='suspended')this.context.resume();this.setVolume();},
  tone(frequency,duration,volume=.12,offset=0,wave='sine',destination=this.effectsGain){
    if(!this.context||!destination)return;
    const start=this.context.currentTime+offset;
    const osc=this.context.createOscillator();
    const gain=this.context.createGain();
    osc.type=wave;
    osc.frequency.setValueAtTime(frequency,start);
    gain.gain.setValueAtTime(.0001,start);
    gain.gain.exponentialRampToValueAtTime(volume,start+.012);
    gain.gain.exponentialRampToValueAtTime(.0001,start+duration);
    osc.connect(gain);gain.connect(destination);
    osc.start(start);osc.stop(start+duration+.02);
  },
  notes(name){
    const patterns={
      button:[[420,.07,.045,'sine']],
      card:[[392,.09,.08,'sine'],[523.25,.12,.07,'sine',.05]],
      select:[[330,.06,.055,'triangle'],[440,.08,.05,'triangle',.045]],
      move:[[260,.08,.07,'triangle'],[390,.12,.06,'sine',.07]],
      deploy:[[196,.08,.07,'triangle'],[392,.16,.09,'sine',.05],[523.25,.18,.055,'sine',.12]],
      capture:[[196,.08,.09,'triangle'],[98,.18,.08,'sine',.06],[392,.08,.045,'sine',.14]],
      shuffle:[
        [520,.045,.055,'triangle'],[390,.045,.05,'triangle',.055],[620,.06,.05,'triangle',.11],
        [440,.06,.05,'triangle',.17],[660,.11,.055,'sine',.24]
      ],
      discard:[[392,.09,.07,'triangle'],[220,.16,.06,'sine',.08]],
      victory:[[392,.15,.07,'sine'],[493.88,.15,.07,'sine',.14],[587.33,.22,.08,'sine',.28],[783.99,.28,.07,'sine',.45]],
      defeat:[[220,.16,.07,'triangle'],[174.61,.18,.07,'triangle',.16],[146.83,.25,.06,'triangle',.34]]
    };
    return patterns[name]||patterns.button;
  },
  effect(name){
    this.unlock();
    if(!this.context||CM.progress?.settings?.effectsEnabled===false)return;
    this.notes(name).forEach(([frequency,duration,volume,wave,offset])=>this.tone(frequency,duration,volume,offset||0,wave));
  }
};
