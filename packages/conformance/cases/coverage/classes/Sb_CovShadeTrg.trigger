// Coverage probe: a trigger (case coverage/Tst_CovTrigger). It does nothing for a record another case saves.
trigger Sb_CovShadeTrg on Sb_Shade__c (before insert, after insert, before update) {
    if (Trigger.new[0].Name?.startsWith('sbcov') == true) {
        if (Trigger.isBefore && Trigger.isInsert) {
            for (Sb_Shade__c s : Trigger.new) {
                s.Name = s.Name + '!';
            }
        } else if (Trigger.isUpdate) {
            Trigger.new[0].addError(
                'no updates');
        }
        switch on Trigger.operationType {
            when AFTER_INSERT {
                Integer n = Trigger.new.size();
                System.debug(n);
            }
            when else {
            }
        }
    }
}
