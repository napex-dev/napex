// String.format turns every argument into text once, in order, before it fills the pattern: an argument used twice or not at all is still converted once.
List<String> out = new List<String>();
List<Object> args = new List<Object>{ new Str_Counted('a'), new Str_Counted('b'), new Str_Counted('c') };
String twice = String.format('{0} {1} {0} {1} {0}', args);
out.add('twice ' + twice);
out.add('calls ' + Str_Counted.calls);
Str_Counted.calls.clear();
String unused = String.format('{2}', new List<Object>{ new Str_Counted('x'), new Str_Counted('y'), new Str_Counted('z') });
out.add('unused ' + unused);
out.add('calls ' + Str_Counted.calls);
Str_Counted.calls.clear();
String none = String.format('plain', new List<Object>{ new Str_Counted('p') });
out.add('none ' + none + ' ' + Str_Counted.calls);
Str_Counted.calls.clear();
String outOfRange = String.format('{0}{5}', new List<Object>{ new Str_Counted('q') });
out.add('out of range ' + outOfRange + ' ' + Str_Counted.calls);
for (String s : out) System.debug(s);
