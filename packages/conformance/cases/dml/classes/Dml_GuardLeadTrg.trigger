trigger Dml_GuardLeadTrg on Lead (before update, after update) {
    if (Dml_Guard.refuse != null) Dml_Guard.run(Trigger.new);
    if (Dml_Guard.retitle != null && Trigger.isBefore) for (Lead l : Trigger.new) l.Title = Dml_Guard.retitle;
}
