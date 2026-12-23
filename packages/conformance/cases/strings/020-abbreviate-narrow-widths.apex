// String.abbreviate under the minimum width (dlrs abbreviates by a field's length, which can be 1 to 3).
List<Integer> widths = new List<Integer>{ -1, 0, 1, 2, 3, 4, 5, 8 };
for (Integer w : widths) {
    try {
        System.debug('hello world ' + w + ': ' + 'hello world'.abbreviate(w));
    } catch (Exception e) {
        System.debug('hello world ' + w + ': ' + e.getTypeName() + ': ' + e.getMessage());
    }
}
for (Integer w : new List<Integer>{ 0, 2, 3, 4 }) {
    try {
        System.debug('abc ' + w + ': ' + 'abc'.abbreviate(w));
    } catch (Exception e) {
        System.debug('abc ' + w + ': ' + e.getTypeName() + ': ' + e.getMessage());
    }
}
try {
    System.debug('empty 2: [' + ''.abbreviate(2) + ']');
} catch (Exception e) {
    System.debug('empty 2: ' + e.getTypeName() + ': ' + e.getMessage());
}
try {
    System.debug('null width: ' + 'abc'.abbreviate(null));
} catch (Exception e) {
    System.debug('null width: ' + e.getTypeName() + ': ' + e.getMessage());
}
