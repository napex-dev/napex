List<Object> values = new List<Object>{ 1, 'true', 0, '', 1.5, null, true, false, Date.newInstance(2026, 1, 2) };
for (Object o : values) {
    System.debug(o + ' == false: ' + (o == false) + ' | != false: ' + (o != false) + ' | == true: ' + (o == true));
}
