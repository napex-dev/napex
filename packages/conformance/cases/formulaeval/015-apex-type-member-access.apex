String[] formulas = new String[] { 'shown', 'notGlobal', 'hidden', 'computed', 'sharedValue', 'SHOWN' };
for (String f : formulas) {
    try {
        FormulaEval.FormulaInstance fx = Formula.builder().withReturnType(FormulaEval.FormulaReturnType.STRING).withType(Sb_FxMixedAccess.class).withFormula(f).build();
        System.debug(f + ' -> ' + fx.evaluate(new Sb_FxMixedAccess()));
    } catch (Exception e) {
        System.debug(f + ' -> ' + e.getTypeName() + ': ' + e.getMessage());
    }
}
