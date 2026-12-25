trigger Sb_ConvertAccountTrg on Account (after insert) {
    for (Account r : Trigger.new) {
        if (r.Name == null || !r.Name.startsWith('Sbcv')) continue;
        Sb_ConvertJob.fired.add('Account ' + r.Name + ' of ' + Trigger.new.size());
        Sb_ConvertJob.queue('Account ' + r.Name);
    }
}
