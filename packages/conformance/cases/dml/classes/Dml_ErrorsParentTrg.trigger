trigger Dml_ErrorsParentTrg on Opportunity (before update) {
    if (Dml_Errors.children != true) return;
    for (Opportunity o : Trigger.new) {
        o.StageName.addError('p9 stage');
        o.addError('p5 record');
        o.Amount.addError('p1 amount');
    }
}
