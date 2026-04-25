-- ============================================================
--  Movie Reservation System — MySQL Schema
-- ============================================================

CREATE DATABASE IF NOT EXISTS movie_reservation;
USE movie_reservation;

-- ----- Users -----
CREATE TABLE IF NOT EXISTS users (
  id            INT          AUTO_INCREMENT PRIMARY KEY,
  name          VARCHAR(120) NOT NULL,
  email         VARCHAR(180) NOT NULL UNIQUE,
  password_hash VARCHAR(255) NOT NULL,
  role          ENUM('user','admin') NOT NULL DEFAULT 'user',
  created_at    DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- ----- Genres -----
CREATE TABLE IF NOT EXISTS genres (
  id   INT         AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(80) NOT NULL UNIQUE
);

-- ----- Actors -----
CREATE TABLE IF NOT EXISTS actors (
  id        INT          AUTO_INCREMENT PRIMARY KEY,
  name      VARCHAR(120) NOT NULL,
  photo_url VARCHAR(500)
);

-- ----- Movies -----
CREATE TABLE IF NOT EXISTS movies (
  id           INT          AUTO_INCREMENT PRIMARY KEY,
  title        VARCHAR(200) NOT NULL,
  description  TEXT,
  duration_min INT          NOT NULL,
  poster_url   VARCHAR(500),
  trailer_url  VARCHAR(500),
  rating       DECIMAL(3,1),
  language     VARCHAR(60)  DEFAULT 'English',
  release_date DATE,
  created_at   DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- ----- Movie ↔ Genre (M2M) -----
CREATE TABLE IF NOT EXISTS movie_genres (
  movie_id INT NOT NULL,
  genre_id INT NOT NULL,
  PRIMARY KEY (movie_id, genre_id),
  FOREIGN KEY (movie_id) REFERENCES movies(id) ON DELETE CASCADE,
  FOREIGN KEY (genre_id) REFERENCES genres(id) ON DELETE CASCADE
);

-- ----- Movie ↔ Actor (M2M) -----
CREATE TABLE IF NOT EXISTS movie_actors (
  movie_id INT NOT NULL,
  actor_id INT NOT NULL,
  PRIMARY KEY (movie_id, actor_id),
  FOREIGN KEY (movie_id) REFERENCES movies(id) ON DELETE CASCADE,
  FOREIGN KEY (actor_id) REFERENCES actors(id)  ON DELETE CASCADE
);

-- ----- Theaters -----
CREATE TABLE IF NOT EXISTS theaters (
  id             INT          AUTO_INCREMENT PRIMARY KEY,
  name           VARCHAR(120) NOT NULL,
  total_rows     INT          NOT NULL,
  seats_per_row  INT          NOT NULL
);

-- ----- Seats -----
CREATE TABLE IF NOT EXISTS seats (
  id           INT         AUTO_INCREMENT PRIMARY KEY,
  theater_id   INT         NOT NULL,
  row_label    CHAR(2)     NOT NULL,   -- 'A', 'B' … 'Z'
  seat_number  INT         NOT NULL,
  seat_type    ENUM('standard','premium','vip') NOT NULL DEFAULT 'standard',
  UNIQUE KEY uq_seat (theater_id, row_label, seat_number),
  FOREIGN KEY (theater_id) REFERENCES theaters(id) ON DELETE CASCADE
);

-- ----- Schedules -----
CREATE TABLE IF NOT EXISTS schedules (
  id          INT          AUTO_INCREMENT PRIMARY KEY,
  movie_id    INT          NOT NULL,
  theater_id  INT          NOT NULL,
  start_time  DATETIME     NOT NULL,
  end_time    DATETIME     NOT NULL,
  price       DECIMAL(8,2) NOT NULL,
  is_active   TINYINT(1)   NOT NULL DEFAULT 1,
  created_at  DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (movie_id)   REFERENCES movies(id)   ON DELETE CASCADE,
  FOREIGN KEY (theater_id) REFERENCES theaters(id) ON DELETE CASCADE
);

-- ----- Reservations -----
CREATE TABLE IF NOT EXISTS reservations (
  id                 INT          AUTO_INCREMENT PRIMARY KEY,
  user_id            INT          NOT NULL,
  schedule_id        INT          NOT NULL,
  total_price        DECIMAL(8,2) NOT NULL,
  status             ENUM('pending','paid','cancelled') NOT NULL DEFAULT 'pending',
  stripe_payment_id  VARCHAR(255),
  created_at         DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id)     REFERENCES users(id)     ON DELETE CASCADE,
  FOREIGN KEY (schedule_id) REFERENCES schedules(id) ON DELETE CASCADE
);

-- ----- Reservation ↔ Seat (M2M) -----
CREATE TABLE IF NOT EXISTS reservation_seats (
  reservation_id INT NOT NULL,
  seat_id        INT NOT NULL,
  schedule_id    INT NOT NULL,   -- duplicate for fast conflict checks
  PRIMARY KEY (seat_id, schedule_id),  -- prevents double-booking
  FOREIGN KEY (reservation_id) REFERENCES reservations(id) ON DELETE CASCADE,
  FOREIGN KEY (seat_id)        REFERENCES seats(id)        ON DELETE CASCADE,
  FOREIGN KEY (schedule_id)    REFERENCES schedules(id)    ON DELETE CASCADE
);

-- ----- Indexes -----
CREATE INDEX idx_schedules_movie    ON schedules (movie_id);
CREATE INDEX idx_schedules_start    ON schedules (start_time);
CREATE INDEX idx_reservations_user  ON reservations (user_id);
CREATE INDEX idx_res_seats_schedule ON reservation_seats (schedule_id);
