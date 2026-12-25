trigger Sb_ConvertLeadTrg on Lead (before update, after update) {
    for (Lead r : Trigger.new) {
        if (r.LastName == null || !r.LastName.startsWith('Sbcv') || !r.IsConverted) continue;
        String phase = Trigger.isBefore ? 'before ' : 'after ';
        Sb_ConvertJob.fired.add(phase + r.LastName + ' of ' + Trigger.new.size());
        Sb_ConvertJob.queue('lead ' + phase + r.LastName);
        if (r.LastName.endsWith(Trigger.isBefore ? 'bad' : 'late')) throw new Sb_ConvertException('refused ' + r.LastName);
    }
}
