// TEXT writes a number in plain digits, however small or large.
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
System.debug(t.eval(a, 'TEXT(0.0000001)'));
System.debug(t.eval(a, 'TEXT(0.0000000001)'));
System.debug(t.eval(a, 'TEXT(-0.00000012345)'));
System.debug(t.eval(a, 'TEXT(0.000000000000000000000000000001)'));
System.debug(t.eval(a, 'TEXT(1000000000000000000000)'));
System.debug(t.eval(a, 'TEXT(1000000000000000000000000000000)'));
System.debug(t.eval(a, 'TEXT(-1000000000000000000000000000000)'));
System.debug(t.eval(a, 'TEXT(10000000000 * 10000000000 * 10000000000)'));
System.debug(t.eval(a, 'TEXT(1.50)'));
System.debug(t.eval(a, 'TEXT(100)'));
System.debug(t.eval(a, 'TEXT(100.00)'));
System.debug(t.eval(a, 'TEXT(0.1 + 0.2)'));
System.debug(t.eval(a, 'TEXT(1 / 8)'));
System.debug(t.eval(a, 'TEXT(10 ^ 30)'));
System.debug(t.eval(a, 'TEXT(10 ^ -10)'));
System.debug(t.eval(a, 'TEXT(0)'));
System.debug(t.eval(a, 'TEXT(-0.0)'));
System.debug(t.eval(a, '\'n\' & 0.0000000001'));
