enum Status { OPEN, CLOSED }
class Ticket {
    Status state = Status.OPEN;
    Status other;
}
Ticket t = new Ticket();
System.debug(t);
System.debug(t.state.ordinal());
