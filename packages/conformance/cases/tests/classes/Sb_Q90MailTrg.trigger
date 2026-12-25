trigger Sb_Q90MailTrg on Sb_Nest__c (before insert, after insert) {
    for (Sb_Nest__c n : Trigger.new) {
        if (n.Code__c == 'Q90') {
            if (Trigger.isBefore) {
                n.Note__c = 'before ' + n.Mail__c;
            } else {
                n.addError('after ' + n.Mail__c + ' | ' + n.Note__c);
            }
        }
    }
}
