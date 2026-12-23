List<String> s = new List<String>();
for (Integer i = 0; i < 40; i++) s.add(String.valueOf(Math.mod(i * 7, 13)) + '-' + i);
s.sort(new Stb_LenCmp());
System.debug(String.join(s, ' '));
List<String> big = new List<String>();
for (Integer i = 0; i < 300; i++) big.add(String.valueOf(Math.mod(i * 37, 101)) + '-' + i);
big.sort(new Stb_LenCmp());
System.debug(String.join(big, ' '));
