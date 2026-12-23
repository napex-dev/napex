Time t = Time.newInstance(8, 5, 3, 7);
System.debug(t);
System.debug(String.valueOf(t) + ' ' + t.hour() + ' ' + t.minute() + ' ' + t.second() + ' ' + t.millisecond());
System.debug(t.addHours(20) + ' ' + t.addMinutes(-10) + ' ' + t.addSeconds(60) + ' ' + t.addMilliseconds(1000));
System.debug((t < Time.newInstance(9, 0, 0, 0)) + ' ' + (t == Time.newInstance(8, 5, 3, 7)));
System.debug(JSON.serialize(t));
