public class Cond {
    private String text;
    public Cond(String t) { text = t; }
    public override String toString() { return '(' + text + ')'; }
}
public class Plain { public String a = 'x'; }
List<Object> conds = new List<Object>{ new Cond('a = 1'), new Cond('b = 2') };
System.debug(String.format('{0} AND {1}', conds));
System.debug(String.format('{1} {0}', new List<Object>{ new Cond('z'), 'y' }));
System.debug(String.format('{0}', new List<Object>{ new Plain() }));
System.debug(String.format('{0}', new List<Object>{ new Account(Name = 'A') }));
System.debug(String.format('{0}', new List<Object>{ new List<String>{ 'p', 'q' } }));
System.debug(String.format('{0}', new List<Object>{ new Map<String, Integer>{ 'k' => 1 } }));
System.debug(String.format('{0}', new List<Object>{ Account.SObjectType }));
System.debug(String.format('{0}', new List<Object>{ new Cond[]{ new Cond('c') } }));
