// derived fields: say what the case shows, then show each value with System.debug, one per line.
Contact ada = new Contact(FirstName = 'Ada', LastName = 'SbEval', MailingCity = 'London');
insert ada;
Sb_Reader__c r = new Sb_Reader__c(Contact__c = ada.Id);
for (String text : new List<String>{ 'Contact__r.Name', 'IF(Contact__r.IsDeleted, "deleted", "live")' }) {
    try {
        System.debug(Formula.builder()
            .withType(Sb_Reader__c.class)
            .withReturnType(FormulaEval.FormulaReturnType.STRING)
            .withFormula(text)
            .build()
            .evaluate(r));
    } catch (Exception e) {
        System.debug(e.getTypeName() + ': ' + e.getMessage());
    }
}
for (String text : new List<String>{ 'Name', 'IF(IsDeleted, "deleted", "live")' }) {
    try {
        System.debug(Formula.builder()
            .withType(Contact.class)
            .withReturnType(FormulaEval.FormulaReturnType.STRING)
            .withFormula(text)
            .build()
            .evaluate(new Contact(FirstName = 'Ada', LastName = 'SbEval')));
    } catch (Exception e) {
        System.debug(e.getTypeName() + ': ' + e.getMessage());
    }
}
