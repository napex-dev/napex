class Counter {
    Integer start = log('start', 10);
    Integer step = log('step', 2);
    Counter() {
        System.debug('ctor ' + start + ' ' + step);
        start = 0;
    }
    Integer log(String name, Integer v) {
        System.debug('init ' + name);
        return v;
    }
}
Counter c = new Counter();
System.debug(c.start);
