void tryCast(Object o, String target) {
    try {
        Object r;
        if (target == 'Integer') r = (Integer) o;
        if (target == 'Long') r = (Long) o;
        if (target == 'Decimal') r = (Decimal) o;
        if (target == 'Double') r = (Double) o;
        System.debug(target + ' ok ' + r);
    } catch (Exception e) {
        System.debug(target + ' ' + e.getMessage());
    }
}
tryCast(5L, 'Decimal');
tryCast(5L, 'Double');
tryCast(2.5, 'Integer');
tryCast(2.5, 'Long');
tryCast(2.5d, 'Integer');
tryCast(2.5d, 'Long');
tryCast(0.1d, 'Decimal');
