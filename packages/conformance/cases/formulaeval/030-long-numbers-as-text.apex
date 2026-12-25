// TEXT writes a quotient and a long number with all the digits the org computes.
class Sb_Text {
    String eval(Account a, String text) {
        try {
            Object v = Formula.builder().withType(Account.class).withReturnType(FormulaEval.FormulaReturnType.STRING).withFormula(text).build().evaluate(a);
            return text + ' = ' + v;
        } catch (Exception e) {
            return text + ' threw ' + e.getTypeName() + ': ' + e.getMessage();
        }
    }
}
Sb_Text t = new Sb_Text();
Account a = new Account(Name = 'Acme', AnnualRevenue = 0.01);
System.debug(t.eval(a, 'TEXT(123456789012345678)'));
System.debug(t.eval(a, 'TEXT(123456789012345.678)'));
System.debug(t.eval(a, 'TEXT(1 / 3)'));
System.debug(t.eval(a, 'TEXT(2 / 3)'));
System.debug(t.eval(a, 'TEXT(10 / 3)'));
System.debug(t.eval(a, 'TEXT(1 / 7000000)'));
