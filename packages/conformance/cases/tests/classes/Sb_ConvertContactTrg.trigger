trigger Sb_ConvertContactTrg on Contact (after insert) {
    for (Contact r : Trigger.new) {
        if (r.LastName == null || !r.LastName.startsWith('Sbcv')) continue;
        Sb_ConvertJob.fired.add('Contact ' + r.LastName + ' of ' + Trigger.new.size());
        Sb_ConvertJob.queue('Contact ' + r.LastName);
    }
}
