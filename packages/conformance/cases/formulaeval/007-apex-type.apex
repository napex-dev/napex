Sb_FxAccountRecord rec = new Sb_FxAccountRecord();
rec.newSobject = new Account(Name = 'Acme', Description = 'Big');
FormulaEval.FormulaInstance fx = Formula.builder()
    .withReturnType(FormulaEval.FormulaReturnType.BOOLEAN)
    .withGlobalVariables(FormulaEval.FormulaGlobal.values())
    .withType(Sb_FxAccountRecord.class)
    .withFormula('record.Name = "Acme"')
    .build();
System.debug('match ' + fx.evaluate(rec));
rec.newSobject = new Account(Name = 'Other');
System.debug('no match ' + fx.evaluate(rec));
System.debug('referenced ' + fx.getReferencedFields());
FormulaEval.FormulaInstance fields = Formula.builder()
    .withReturnType(FormulaEval.FormulaReturnType.STRING)
    .withType(Sb_FxAccountRecord.class)
    .withFormula('label & "/" & TEXT(count) & "/" & record.Name')
    .build();
System.debug('fields ' + fields.evaluate(rec));
System.debug('referenced ' + fields.getReferencedFields());
FormulaEval.FormulaInstance nullField = Formula.builder()
    .withReturnType(FormulaEval.FormulaReturnType.BOOLEAN)
    .withType(Sb_FxAccountRecord.class)
    .withFormula('CONTAINS(record.Description, "example")')
    .build();
System.debug('null field ' + nullField.evaluate(rec));
rec.newSobject = null;
try {
    System.debug('null record ' + nullField.evaluate(rec));
} catch (Exception e) {
    System.debug('null record -> ' + e.getTypeName() + ': ' + e.getMessage());
}
