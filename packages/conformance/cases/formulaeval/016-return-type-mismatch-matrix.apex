Map<String, String> formulas = new Map<String, String>{
    'text' => 'Name',
    'number' => 'NumberOfEmployees + 1',
    'boolean' => 'Name = "x"',
    'date' => 'TODAY()',
    'datetime' => 'NOW()'
};
FormulaEval.FormulaReturnType[] types = new FormulaEval.FormulaReturnType[] {
    FormulaEval.FormulaReturnType.STRING, FormulaEval.FormulaReturnType.BOOLEAN, FormulaEval.FormulaReturnType.INTEGER, FormulaEval.FormulaReturnType.DECIMAL,
    FormulaEval.FormulaReturnType.DATE, FormulaEval.FormulaReturnType.DATETIME, FormulaEval.FormulaReturnType.TIME, FormulaEval.FormulaReturnType.DOUBLE,
    FormulaEval.FormulaReturnType.LONG, FormulaEval.FormulaReturnType.ID
};
for (String kind : new List<String>(formulas.keySet())) {
    for (FormulaEval.FormulaReturnType t : types) {
        try {
            Formula.builder().withType(Account.class).withReturnType(t).withFormula(formulas.get(kind)).build();
            System.debug(kind + ' as ' + t + ': built');
        } catch (Exception e) {
            System.debug(kind + ' as ' + t + ': ' + e.getMessage());
        }
    }
}
