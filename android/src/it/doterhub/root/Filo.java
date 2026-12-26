package it.doterhub.root;

import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.app.Service;
import android.content.Intent;
import android.graphics.drawable.Icon;
import android.os.IBinder;

/** Tiene il filo con il PC mentre l'app e' ridotta; quando l'app viene scorsa via dai recenti spegne Tailscale. */
public class Filo extends Service {
    static final String STOP = "stop";

    @Override public int onStartCommand(Intent i, int f, int id) {
        // Android la vuole subito, anche se stiamo per chiudere
        NotificationManager m = getSystemService(NotificationManager.class);
        NotificationChannel c = new NotificationChannel("filo", "Collegamento al PC", NotificationManager.IMPORTANCE_LOW);
        c.setShowBadge(false); m.createNotificationChannel(c);
        int q = PendingIntent.FLAG_IMMUTABLE | PendingIntent.FLAG_UPDATE_CURRENT;
        startForeground(1, new Notification.Builder(this, "filo").setSmallIcon(R.drawable.sagoma).setContentTitle("Root e' collegata al PC".replace("e'", "\u00e8"))
            .setContentText("Si stacca quando chiudi l'app").setOngoing(true).setColor(0xffa99cff)
            .setContentIntent(PendingIntent.getActivity(this, 0, new Intent(this, Main.class).setAction(Intent.ACTION_MAIN).addCategory(Intent.CATEGORY_LAUNCHER), q))
            .addAction(new Notification.Action.Builder((Icon) null, "Spegni", PendingIntent.getService(this, 1, new Intent(this, Filo.class).setAction(STOP), q)).build()).build());
        if (i != null && STOP.equals(i.getAction())) { if (Main.io != null) Main.io.finishAndRemoveTask(); spegni(); }
        return START_NOT_STICKY;
    }

    @Override public void onTaskRemoved(Intent i) { spegni(); }

    void spegni() {
        sendBroadcast(new Intent(Main.TS + ".DISCONNECT_VPN").setClassName(Main.TS, Main.TS + ".IPNReceiver").addFlags(Intent.FLAG_INCLUDE_STOPPED_PACKAGES));
        stopForeground(STOP_FOREGROUND_REMOVE); stopSelf();
    }

    @Override public IBinder onBind(Intent i) { return null; }
}
