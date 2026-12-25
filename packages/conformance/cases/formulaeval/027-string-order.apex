// Text is ordered by UTF-16 code unit.
class Sb_Order {
    String eval(Account a, String text) {
        try {
            Object v = Formula.builder().withType(Account.class).withReturnType(FormulaEval.FormulaReturnType.BOOLEAN).withFormula(text).build().evaluate(a);
            return String.valueOf(v);
        } catch (Exception e) {
            return 'threw ' + e.getTypeName() + ': ' + e.getMessage();
        }
    }
}
Sb_Order c = new Sb_Order();
Account a = new Account(Name = 'Acme');
String astral = '\uD83D\uDE00';
String high = '\uFFFD';
List<String> lefts = new List<String>{ astral, 'B', 'a', 'é', 'Z', 'a ', 'ab', '10', 'å', '_' };
List<String> rights = new List<String>{ high, 'a', 'B', 'f', 'a', 'a', 'b', '9', 'z', 'a' };
for (Integer i = 0; i < lefts.size(); i++) {
    for (String op : new List<String>{ '<', '>=' }) {
        System.debug(i + ' ' + op + ' ' + c.eval(a, '"' + lefts[i] + '" ' + op + ' "' + rights[i] + '"'));
    }
}
