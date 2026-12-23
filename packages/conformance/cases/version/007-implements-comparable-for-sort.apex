List<Object> items = new List<Object>{new Version(2,0), new Version(1,0)};
System.debug(items[0] instanceof Comparable);
System.debug(new Version(1,0) instanceof Comparable);
