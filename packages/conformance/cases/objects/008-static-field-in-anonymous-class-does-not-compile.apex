class Ticket {
    static Integer issued = 0;
    Integer number;
    Ticket() {
        issued++;
        number = issued;
    }
    static Integer count() {
        return issued;
    }
}
Ticket a = new Ticket();
Ticket b = new Ticket();
System.debug(a.number + ' ' + b.number);
System.debug(Ticket.count());
System.debug(Ticket.issued);
