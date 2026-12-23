String[] formulas = new String[] { 'Bogus', 'Bogus__c', 'Owner.Bogus', 'Parent.Name', 'Name.Bogus', 'NoSuchObject__r.Name' };
for (String f : formulas) {
    try {
        Formula.builder().withType(Account.class).withReturnType(FormulaEval.FormulaReturnType.STRING).withFormula(f).build();
        System.debug(f + ': built');
    } catch (Exception e) {
        System.debug(f + ': ' + e.getTypeName() + ': ' + e.getMessage());
    }
}
