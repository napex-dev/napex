// Math.floor and Math.ceil of each number type: the value and the type of the result.
Integer i = 7;
Long l = 7L;
Decimal d = 2.5;
Decimal neg = -2.5;
Double x = 2.5d;
Double negx = -2.5d;
List<Object> results = new List<Object>{ Math.floor(i), Math.floor(l), Math.floor(d), Math.floor(neg), Math.floor(x), Math.floor(negx), Math.ceil(i), Math.ceil(l), Math.ceil(d), Math.ceil(neg), Math.ceil(x), Math.ceil(negx) };
for (Object o : results) {
    System.debug(o + ' ' + (o instanceof Integer) + ' ' + (o instanceof Long) + ' ' + (o instanceof Decimal) + ' ' + (o instanceof Double));
}
