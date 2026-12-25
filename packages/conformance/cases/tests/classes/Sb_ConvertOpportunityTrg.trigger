trigger Sb_ConvertOpportunityTrg on Opportunity (after insert) {
    for (Opportunity r : Trigger.new) {
        if (r.Name == null || !r.Name.startsWith('Sbcv')) continue;
        Sb_ConvertJob.fired.add('Opportunity ' + r.Name + ' of ' + Trigger.new.size());
        Sb_ConvertJob.queue('Opportunity ' + r.Name);
    }
}
