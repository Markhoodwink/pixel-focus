package ru.markkun.pixelfocus

import android.app.Application
import ru.markkun.pixelfocus.data.PixelFocusRepository

class PixelFocusApplication : Application() {
    lateinit var repository: PixelFocusRepository
        private set

    override fun onCreate() {
        super.onCreate()
        repository = PixelFocusRepository(this)
    }
}
