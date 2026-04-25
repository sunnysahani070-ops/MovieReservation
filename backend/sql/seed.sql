USE movie_reservation;

-- Genres
INSERT IGNORE INTO genres (name) VALUES
  ('Action'), ('Drama'), ('Comedy'), ('Sci-Fi'), ('Horror'),
  ('Romance'), ('Thriller'), ('Animation'), ('Adventure'), ('Fantasy');

-- Actors
INSERT IGNORE INTO actors (name) VALUES
  ('Leonardo DiCaprio'), ('Scarlett Johansson'), ('Robert Downey Jr.'),
  ('Meryl Streep'), ('Tom Hanks'), ('Chadwick Boseman'),
  ('Natalie Portman'), ('Brad Pitt'), ('Jennifer Lawrence'), ('Chris Evans');

-- Movies
INSERT INTO movies (title, description, duration_min, poster_url, rating, language, release_date) VALUES
(
  'Galactic Odyssey',
  'A crew of astronauts embark on a perilous journey beyond the known universe to find a new home for humanity.',
  148,
  'https://images.unsplash.com/photo-1446776811953-b23d57bd21aa?w=400',
  8.4, 'English', '2024-03-15'
),
(
  'Neon Shadows',
  'A cyber-detective in a rain-drenched megalopolis hunts a ghost hacker threatening to collapse civilisation.',
  132,
  'https://images.unsplash.com/photo-1506905925346-21bda4d32df4?w=400',
  7.9, 'English', '2024-05-20'
),
(
  'The Last Bloom',
  'Two strangers cross paths in rural Japan during cherry-blossom season and uncover a decades-old secret.',
  118,
  'https://images.unsplash.com/photo-1522383225653-ed111181a951?w=400',
  8.1, 'English', '2024-02-14'
),
(
  'Iron Storm',
  'An elite special-forces unit must retrieve a stolen nuclear device from a rogue state before dawn.',
  155,
  'https://images.unsplash.com/photo-1440404653325-ab127d49abc1?w=400',
  7.6, 'English', '2024-06-01'
),
(
  'Laugh Factory',
  'Three misfit comedians accidentally stumble into a witness-protection scheme, turning their lives upside down.',
  105,
  'https://images.unsplash.com/photo-1489599849927-2ee91cede3ba?w=400',
  7.2, 'English', '2024-04-10'
);

-- movie_genres
INSERT INTO movie_genres (movie_id, genre_id)
SELECT m.id, g.id FROM movies m JOIN genres g ON 1=1
WHERE (m.title='Galactic Odyssey' AND g.name IN ('Sci-Fi','Adventure'))
   OR (m.title='Neon Shadows'    AND g.name IN ('Thriller','Sci-Fi'))
   OR (m.title='The Last Bloom'  AND g.name IN ('Drama','Romance'))
   OR (m.title='Iron Storm'      AND g.name IN ('Action','Thriller'))
   OR (m.title='Laugh Factory'   AND g.name IN ('Comedy'));

-- movie_actors
INSERT INTO movie_actors (movie_id, actor_id)
SELECT m.id, a.id FROM movies m JOIN actors a ON 1=1
WHERE (m.title='Galactic Odyssey' AND a.name IN ('Leonardo DiCaprio','Scarlett Johansson'))
   OR (m.title='Neon Shadows'    AND a.name IN ('Robert Downey Jr.'))
   OR (m.title='The Last Bloom'  AND a.name IN ('Natalie Portman','Tom Hanks'))
   OR (m.title='Iron Storm'      AND a.name IN ('Chris Evans','Brad Pitt'))
   OR (m.title='Laugh Factory'   AND a.name IN ('Jennifer Lawrence'));

-- Theaters
INSERT INTO theaters (name, total_rows, seats_per_row) VALUES
  ('Grand Hall',  10, 12),
  ('Silver Screen', 8, 10),
  ('VIP Lounge',    5,  8);

-- Generate seats for all theaters
-- (Run after theaters are inserted; this is a helper procedure)
DROP PROCEDURE IF EXISTS generate_seats;
DELIMITER //
CREATE PROCEDURE generate_seats()
BEGIN
  DECLARE t_id    INT;
  DECLARE t_rows  INT;
  DECLARE t_cols  INT;
  DECLARE done    INT DEFAULT FALSE;
  DECLARE r       INT;
  DECLARE c       INT;
  DECLARE s_type  ENUM('standard','premium','vip');

  DECLARE cur CURSOR FOR SELECT id, total_rows, seats_per_row FROM theaters;
  DECLARE CONTINUE HANDLER FOR NOT FOUND SET done = TRUE;

  OPEN cur;
  read_loop: LOOP
    FETCH cur INTO t_id, t_rows, t_cols;
    IF done THEN LEAVE read_loop; END IF;
    SET r = 1;
    WHILE r <= t_rows DO
      SET c = 1;
      WHILE c <= t_cols DO
        -- Front rows = premium, last row = vip, rest = standard
        IF r <= 2 THEN SET s_type = 'premium';
        ELSEIF r = t_rows THEN SET s_type = 'vip';
        ELSE SET s_type = 'standard';
        END IF;
        INSERT IGNORE INTO seats (theater_id, row_label, seat_number, seat_type)
          VALUES (t_id, CHAR(64 + r), c, s_type);
        SET c = c + 1;
      END WHILE;
      SET r = r + 1;
    END WHILE;
  END LOOP;
  CLOSE cur;
END //
DELIMITER ;

CALL generate_seats();

-- Schedules (next 7 days, two shows per day per theater for first 2 movies)
INSERT INTO schedules (movie_id, theater_id, start_time, end_time, price)
SELECT
  m.id,
  t.id,
  DATE_ADD(NOW(), INTERVAL d DAY) + INTERVAL IF(show_num=1, 14, 19) HOUR,
  DATE_ADD(NOW(), INTERVAL d DAY) + INTERVAL IF(show_num=1, 14, 19) HOUR + INTERVAL m.duration_min MINUTE,
  CASE WHEN t.name='VIP Lounge' THEN 25.00
       WHEN t.name='Silver Screen' THEN 15.00
       ELSE 12.00 END
FROM movies m
JOIN theaters t ON 1=1
JOIN (SELECT 0 d UNION SELECT 1 UNION SELECT 2 UNION SELECT 3
      UNION SELECT 4 UNION SELECT 5 UNION SELECT 6) days ON 1=1
JOIN (SELECT 1 show_num UNION SELECT 2) shows ON 1=1
WHERE m.title IN ('Galactic Odyssey','Neon Shadows','Iron Storm')
  AND t.name IN ('Grand Hall','Silver Screen');

-- Admin user  (password: Admin@123)
INSERT IGNORE INTO users (name, email, password_hash, role) VALUES
  ('Admin', 'admin@movies.com',
   '$2a$12$LQv3c1yqBWVHxkd0LHAkCOYz6TtxMQJqhN8/LewdBP33oW/X8YILK',
   'admin');
