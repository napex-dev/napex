// A Date where a Datetime is wanted: a constructor argument, a variable, a return value, a call argument. The value becomes a Datetime at midnight, so a cast of it through Object succeeds.
Date day = Date.newInstance(2024, 2, 29);
Sb_DateHolder h = new Sb_DateHolder(day, true);
System.debug('constructor ' + h.held);
System.debug('constructor is Datetime ' + ((Object) h.held instanceof Datetime) + ' is Date ' + ((Object) h.held instanceof Date));
Datetime v = day;
System.debug('variable ' + v);
System.debug('return ' + Sb_DateHolder.viaReturn(day));
Object o = Sb_DateHolder.describe(day);
System.debug('through Object ' + o + ' is Datetime ' + (o instanceof Datetime) + ' is Date ' + (o instanceof Date));
List<Datetime> times = new List<Datetime>{ day };
System.debug('list element ' + times[0]);
