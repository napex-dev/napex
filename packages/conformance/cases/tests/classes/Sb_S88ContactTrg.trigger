trigger Sb_S88ContactTrg on Contact (before insert) {
    for (Contact c : Trigger.new) {
        if (c.LastName == 'Sbs88 con add') c.addError('Sbs88 contact trigger.');
        if (c.LastName == 'Sbs88 con field') c.LastName.addError('Sbs88 contact field.');
    }
}
