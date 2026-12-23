List<String> xs = new List<String>{'a'};
xs.add(1, 'end');
xs.add(0, 'start');
System.debug(xs);
xs.add(4, 'past');
