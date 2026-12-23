String[] formulas = new String[] { 'This will not compile!!!', 'Name = ', 'UNKNOWNFUNCTION(Name)', 'NoSuchField__c = "a"', 'Name & 1 +', '' };
for (String f : formulas) {
    try {
        Formula.builder().withType(Account.class).withReturnType(FormulaEval.FormulaReturnType.BOOLEAN).withFormula(f).build();
        System.debug('built ' + f);
    } catch (Exception e) {
        System.debug(f + ' -> ' + e.getTypeName() + ': ' + e.getMessage());
    }
}
