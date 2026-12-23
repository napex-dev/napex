// A null in String.join and in String.valueOf.
Decimal none;
String noText;
System.debug('[' + String.join(new List<String>{ null }, ', ') + ']');
System.debug('[' + String.join(new List<String>{ 'a', null, 'b' }, ', ') + ']');
System.debug('[' + String.join(new List<String>{ null, null }, ', ') + ']');
System.debug('[' + String.join(new List<Object>{ 1, null, none }, '-') + ']');
System.debug(String.valueOf(none) == null);
System.debug(String.valueOf(noText) == null);
System.debug('[' + String.valueOf(none) + ']');
