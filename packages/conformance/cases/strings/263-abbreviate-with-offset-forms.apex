// The forms String.abbreviate gives from an offset inside, at the end of and past a long String.
String s = 'abcdefghijklmnopqrst';
for (Integer w : new List<Integer>{ 4, 6, 7, 8, 10, 19, 20, 21 }) {
  for (Integer o : new List<Integer>{ 4, 5, 10, 16, 17, 19, 20, 21, 99 }) {
    try { System.debug(w + ' ' + o + ': ' + s.abbreviate(w, o)); } catch (Exception e) { System.debug(w + ' ' + o + ': ' + e.getTypeName() + ': ' + e.getMessage()); }
  }
}
