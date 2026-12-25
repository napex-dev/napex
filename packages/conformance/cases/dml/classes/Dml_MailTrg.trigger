// Gated on the case's own records (cases dml/915).
trigger Dml_MailTrg on Contact (before insert, after insert, before update, after update) {
    for (Contact c : Trigger.new) {
        if (c.LastName == null || !c.LastName.startsWith('Sbmail')) continue;
        System.debug(Trigger.operationType + ' ' + c.LastName + ' ' + c.Email);
        if (!Trigger.isBefore) continue;
        if (c.LastName == 'Sbmail fix') c.Email = 'fixed@b.dk';
        if (c.LastName == 'Sbmail break') c.Email = 'a@b';
        if (c.LastName == 'Sbmail error') c.addError('refused by the trigger');
    }
}
