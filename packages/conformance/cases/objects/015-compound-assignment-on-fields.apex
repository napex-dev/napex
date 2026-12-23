class Acc {
    Integer total = 0;
    String log = '';
}
Acc a = new Acc();
a.total += 5;
a.total *= 3;
a.total++;
++a.total;
a.log += 'x';
a.log += 1;
System.debug(a.total);
System.debug(a.log);
