Comparator<Integer> c = new Stb_Cmp();
List<Integer> l = new List<Integer>{ 1, 3, 2 };
l.sort(c);
System.debug(l);
Comparator<String> wrong = new Stb_StrCmp();
List<Integer> m = new List<Integer>{ 1, 3, 2 };
m.sort(wrong);
