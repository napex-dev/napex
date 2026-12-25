trigger Sb_S88OppTrg on Opportunity (before insert, before update) {
    for (Opportunity o : Trigger.new) {
        if (o.Name == 'Sbs88 opp add') o.addError('Sbs88 opportunity trigger.');
        if (o.Name == 'Sbs88 stage' && o.Description != null) o.StageName = o.Description;
    }
}
