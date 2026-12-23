// Which uses of a class's nested types run its static initialization.
System.debug('1 start');
System.debug(Stat_Lazy.Mode.ONE.name());
System.debug('2 after the enum constant');
System.debug(Stat_Lazy.Mode.values().size() + ' ' + Stat_Lazy.Mode.valueOf('TWO'));
System.debug('3 after values');
Stat_Lazy.Item item = new Stat_Lazy.Item();
System.debug('4 after constructing a nested class ' + item.v);
Object o = new Stat_Lazy.Holder();
System.debug('5 ' + (o instanceof Stat_Lazy.Holder) + ' ' + Stat_Lazy.Item.class.getName());
System.debug('6 before the static');
System.debug(Stat_Lazy.loaded);
System.debug('7 end');
