// arrays of arrays: what new T[][]{} holds, what its runtime type is, and a sized creation that is then indexed.
public class Row {}
public enum Color { RED }
public interface Shape {}

String[][] none = new String[][]{};
System.debug(none.size());
System.debug(none.isEmpty());
System.debug(none);

String[][] grid = new String[][]{ new String[]{ 'a', null }, null, new String[]{} };
System.debug(grid.size());
System.debug(grid);
System.debug(grid[0].size());
System.debug(grid[0][1] == null);
System.debug(grid[1] == null);
System.debug(grid[2].size());
grid[0][1] = 'b';
grid[2].add('c');
grid.add(new String[]{ 'd' });
System.debug(grid);
System.debug(JSON.serialize(grid));

String[][] holes = new String[][]{ null };
System.debug(holes.size());
System.debug(holes[0]);
try {
    System.debug(holes[0][0]);
} catch (Exception e) {
    System.debug(e.getTypeName() + ': ' + e.getMessage());
}
try {
    System.debug(none[0]);
} catch (Exception e) {
    System.debug(e.getTypeName() + ': ' + e.getMessage());
}

Integer[][][] cube = new Integer[][][]{ new Integer[][]{ new Integer[]{ 1, 2 } }, new Integer[][]{} };
System.debug(cube.size());
System.debug(cube[0][0][1]);
System.debug(cube);

Object o = grid;
System.debug(o instanceof List<List<String>>);
System.debug(o instanceof List<List<Object>>);
System.debug(o instanceof List<String>);
System.debug(o instanceof List<Object>);
Object ids = new Id[][]{};
System.debug(ids instanceof List<Id>);
System.debug(ids instanceof List<String>);
System.debug(ids instanceof List<List<String>>);
Object numbers = cube;
System.debug(numbers instanceof List<Integer>);
System.debug(numbers instanceof List<List<Integer>>);
System.debug(numbers instanceof List<List<List<Integer>>>);
Object flags = new Boolean[][]{};
System.debug(flags instanceof List<Boolean>);

List<Object> made = new List<Object>{
    new String[][]{}, new Integer[][][]{}, new Id[][]{}, new Object[][]{}, new SObject[][]{}, new Account[][]{},
    new Row[][]{}, new Shape[][]{}, new Color[][]{}, new Schema.SObjectType[][]{}, new System.Type[][]{}, new Decimal[][]{}
};
for (Object each : made) {
    try {
        Integer wrong = (Integer) each;
    } catch (Exception e) {
        System.debug(e.getMessage());
    }
}

Account[][] accounts = new Account[][]{ new Account[]{ new Account(Name = 'Sb') } };
System.debug(accounts[0][0].Name);
Color[][] colors = new Color[][]{ new Color[]{ Color.RED, null } };
System.debug(colors);
Row[][] made2 = new Row[][]{ new Row[]{ null } };
System.debug(made2);

System.debug(new String[][]{ new String[]{ 'x' } }[0][0]);
System.debug(new String[2][1]);
System.debug(new String[2][0] == null);
try {
    System.debug(new String[2][2]);
} catch (Exception e) {
    System.debug(e.getTypeName() + ': ' + e.getMessage());
}
try {
    System.debug(new String[0][0]);
} catch (Exception e) {
    System.debug(e.getTypeName() + ': ' + e.getMessage());
}
try {
    Integer size = null;
    System.debug(new String[size][0]);
} catch (Exception e) {
    System.debug(e.getTypeName() + ': ' + e.getMessage());
}
